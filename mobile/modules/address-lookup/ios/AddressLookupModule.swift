import CoreLocation
import ExpoModulesCore

public final class AddressLookupModule: Module {
  public func definition() -> ModuleDefinition {
    Name("AddressLookup")

    AsyncFunction("findAddress") { (text: String) -> [String: Any?]? in
      do {
        let places = try await CLGeocoder().geocodeAddressString(text)
        guard let place = places.first, let coordinate = place.location?.coordinate else {
          return nil
        }
        return [
          "latitude": coordinate.latitude,
          "longitude": coordinate.longitude,
          "streetNumber": place.thoroughfare == nil ? nil : place.subThoroughfare
        ]
      } catch let error as CLError where error.code == .geocodeFoundNoResult || error.code == .geocodeFoundPartialResult {
        return nil
      }
    }
  }
}
